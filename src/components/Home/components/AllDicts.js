import React, { useContext, useMemo } from "react";
import { connect } from "react-redux";
import { Container, Icon, Message, Tab } from "semantic-ui-react";
import { gql, useQuery } from "@apollo/client";
import Immutable, { fromJS } from "immutable";
import PropTypes from "prop-types";
import { bindActionCreators } from "redux";

import { chooseTranslation as T } from "api/i18n";
import { goToLanguage } from "components/Home/common";
import LangsNav from "components/Home/components/LangsNav";
import LangsNavAutocomplete from "components/Home/components/LangsNav/LangsNavAutocomplete/index";
import LangsNavList from "components/Home/components/LangsNav/LangsNavList/index";
import Placeholder from "components/Placeholder";
import { setViewMode, setViewSelection } from "ducks/home";
import TranslationContext from "Layout/TranslationContext";
import { assignDictsToTree, buildDictTrees } from "pages/Search/treeBuilder";
import { compositeIdToString as id2str } from "utils/compositeId";

import Tree from "./Tree";

const languageTreeQuery = gql`
  query languageTree(
    $languageId: LingvodocID
    $byGrants: Boolean
    $grantId: Int
    $byOrganizations: Boolean
    $organizationId: Int
  ) {
    language_tree(
      language_id: $languageId
      by_grants: $byGrants
      grant_id: $grantId
      by_organizations: $byOrganizations
      organization_id: $organizationId
    ) {
      tree
      languages {
        id
        translations
        in_toc
        dictionaries(deleted: false, category: 0) {
          id
          translations
          english_status: status(locale_id: 2)
          additional_metadata {
            authors
          }
          perspectives {
            id
            translations
          }
        }
      }
    }
  }
`;

const defaultSelection = {
  languageId: null,
  byGrants: false,
  grantId: null,
  byOrganizations: false,
  organizationId: null
};

export const LanguageTree = ({ sourceSelection, nodeDict, multiple, ...rest }) => {
  const getTranslation = useContext(TranslationContext);

  const { loading, error, data } = useQuery(languageTreeQuery, {
    variables: { ...defaultSelection, ...sourceSelection }
  });

  const tree_data = useMemo(() => {
    if (!data) {
      return null;
    }

    const { tree, languages } = data.language_tree;

    const object_dict = nodeDict ? { ...nodeDict } : {};

    for (const language of languages) {
      object_dict[id2str(language.id)] = language;
    }

    function f(tree) {
      const result = [tree[0] && object_dict[Array.isArray(tree[0]) ? id2str(tree[0]) : tree[0]]];

      if (tree.length > 1) {
        result.push(tree[1].map(f));
      }

      return result;
    }

    return f(tree);
  }, [data]);

  if (error) {
    return (
      <Message compact negative>
        {getTranslation("Language tree data loading error, please contact adiministrators.")}
      </Message>
    );
  }

  if (loading) {
    return (
      <span>
        {getTranslation("Loading language tree data")}... <Icon loading name="spinner" />
      </span>
    );
  }

  if (multiple) {
    return tree_data[1].map((subtree_data, index) => <Tree key={index} tree={subtree_data} {...rest} />);
  }

  if (!tree_data[0] && tree_data.length <= 1) {
    return <h2>{getTranslation("No dictionaries.")}</h2>;
  }

  return <Tree tree={tree_data} {...rest} />;
};

const languageTOCQuery = gql`
  query languageTOC {
    language_toc {
      id
      translations
      dictionary_count(recursive: true)
    }
  }
`;

function AllDicts(props) {
  const { isAuthenticated, selectorMode, viewMode, selectedViewValue, actions } = props;

  const getTranslation = useContext(TranslationContext);
  const { loading, error, data } = useQuery(languageTOCQuery);

  const [language_toc_list, language_map, letter_map] = useMemo(() => {
    if (!data) {
      return [null, null, null];
    }

    const { language_toc } = data;

    const language_toc_list = [];
    const language_map = {};

    for (const language of language_toc) {
      const language_extended = { ...language, translation: T(language.translations) };

      language_toc_list.push(language_extended);
      language_map[id2str(language.id)] = language_extended;
    }

    language_toc_list.sort((language_a, language_b) => {
      const translation_a = language_a.translation;
      const translation_b = language_b.translation;

      const translation_a_lower = translation_a.toLocaleLowerCase();
      const translation_b_lower = translation_b.toLocaleLowerCase();

      if (translation_a_lower < translation_b_lower) {
        return -1;
      } else if (translation_a_lower > translation_b_lower) {
        return 1;
      } else if (translation_a < translation_b) {
        return -1;
      } else if (translation_a > translation_b) {
        return 1;
      }

      return 0;
    });

    const letter_map = {};

    for (const language of language_toc_list) {
      const letter = language.translation[0].toLocaleUpperCase();
      const language_list = letter_map[letter];

      if (!language_list) {
        letter_map[letter] = [language];
      } else {
        language_list.push(language);
      }
    }

    return [language_toc_list, language_map, letter_map];
  }, [data]);

  if (error) {
    return (
      <Container className="published" textAlign="center" style={{ marginTop: "1em" }}>
        <Message compact negative>
          {getTranslation("Language data loading error, please contact adiministrators.")}
        </Message>
      </Container>
    );
  }

  if (loading) {
    return <Placeholder />;
  }

  const onLangSelect = viewMode
    ? e => {
        e.preventDefault();
        goToLanguage(e.target.getAttribute("data-id"));
      }
    : e => {
        e.preventDefault();
        actions.setViewSelection(e.target.getAttribute("data-id"));
      };

  const selectedLanguage = language_map[selectedViewValue];

  return (
    <div>
      <Container className="published">
        <LangsNavAutocomplete data={language_toc_list} onLangSelect={onLangSelect} />
      </Container>

      <Tab
        activeIndex={viewMode == "full" ? 1 : 0}
        onTabChange={(e, data) => actions.setViewMode(data.activeIndex ? "full" : null)}
        panes={[
          {
            menuItem: getTranslation("Contents"),
            render: () => (
              <>
                <LangsNavList data={Object.entries(letter_map)} onLangSelect={onLangSelect} />
                {selectedLanguage && (
                  <LanguageTree
                    sourceSelection={{ languageId: selectedLanguage.id }}
                    canSelectDictionaries={isAuthenticated}
                    selectorMode={selectorMode}
                  />
                )}
              </>
            )
          },
          {
            menuItem: getTranslation("Dictionaries"),
            render: () => (
              <>
                <LangsNavList data={Object.entries(letter_map)} onLangSelect={onLangSelect} />
                <LanguageTree
                  sourceSelection={{}}
                  canSelectDictionaries={isAuthenticated}
                  selectorMode={selectorMode}
                />
              </>
            )
          }
        ]}
      />
    </div>
  );
}

AllDicts.propTypes = {
  isAuthenticated: PropTypes.bool,
  selectorMode: PropTypes.bool
};

AllDicts.defaultProps = {
  isAuthenticated: false,
  selectorMode: false
};

export default connect(
  ({ home: { viewMode, selectedViewValue } }) => ({ viewMode, selectedViewValue }),
  dispatch => ({
    actions: bindActionCreators(
      {
        setViewMode,
        setViewSelection
      },
      dispatch
    )
  })
)(AllDicts);
