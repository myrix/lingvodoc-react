import React, { useContext } from "react";
import { connect } from "react-redux";
import { Link } from "react-router-dom";
import { Button, Checkbox, Dropdown, Icon, Label } from "semantic-ui-react";
import Immutable from "immutable";
import PropTypes from "prop-types";
import { compose, onlyUpdateForKeys } from "recompose";
import { bindActionCreators } from "redux";

import { chooseTranslation as T } from "api/i18n";
import config from "config";
import { toggleDictionary } from "ducks/home";
import TranslationContext from "Layout/TranslationContext";
import { compositeIdToString as id2str } from "utils/compositeId";

import { checkLanguage } from "./LangsNav";

import "../published.scss";

let selectorStatus = false;

function toId(arr, prefix = null) {
  const joiner = prefix ? arr[prefix] : arr;
  return joiner.join("/");
}

const Perspective = ({ dictionary: d, perspective: p }) => (
  <Dropdown.Item as={Link} to={`/dictionary/${toId(d.id)}/perspective/${toId(p.id)}`}>
    {/* Permissions are shown in desktop or proxy version only */}
    {(config.buildType === "desktop" || config.buildType === "proxy") && (
      <span>
        {p.view && <Icon name="book" />}
        {p.edit && <Icon name="edit" />}
        {p.publish && <Icon name="external share" />}
        {p.limited && <Icon name="privacy" />}
      </span>
    )}
    {p.translations && T(p.translations)}
  </Dropdown.Item>
);

Perspective.propTypes = {
  perspective: PropTypes.object.isRequired
};

const Dict = ({ dictionary, actions, selectedDicts, canSelectDictionaries }) => {
  const id = dictionary.id;
  const translations = dictionary.translations;
  const authors = dictionary.additional_metadata.authors;
  const english_status = dictionary.english_status;
  const perspectives = dictionary.perspectives;
  const isDownloaded = dictionary.isDownloaded;
  const isChecked = selectedDicts.has(id);

  const getTranslation = useContext(TranslationContext);

  return (
    <li className="dict">
      {(config.buildType === "desktop" || config.buildType === "proxy") && canSelectDictionaries && (
        <Checkbox defaultChecked={isChecked} onChange={() => actions.toggleDictionary(id)} />
      )}
      {(config.buildType === "desktop" || config.buildType === "proxy") && isDownloaded && <Icon name="download" />}

      <span className="dict-name">
        {translations && T(translations)}{" "}
        {config.buildType === "server" && canSelectDictionaries && english_status === "Published" && (
          <Icon name="globe" />
        )}
      </span>
      {authors && authors.length > 0 && <span className="dict-authors">({authors.join(", ")})</span>}
      {perspectives && !selectorStatus && perspectives.length > 0 && (
        <Dropdown inline text={`${getTranslation("View")} (${perspectives.length})`}>
          <Dropdown.Menu>
            {perspectives.map(pers => (
              <Perspective key={id2str(pers.id)} dictionary={dictionary} perspective={pers} />
            ))}
          </Dropdown.Menu>
        </Dropdown>
      )}

      {selectorStatus && (
        <Link to="/distance_map/selected_languages" state={{ mainPerspectives: perspectives }}>
          {" "}
          <Button size="tiny" style={{ margin: "0 0 3px 0" }}>
            {" "}
            {getTranslation("Select dictionary")}{" "}
          </Button>
        </Link>
      )}
    </li>
  );
};

Dict.propTypes = {
  dictionary: PropTypes.object.isRequired,
  actions: PropTypes.shape({
    toggleDictionary: PropTypes.func.isRequired
  }).isRequired,
  selectedDicts: PropTypes.instanceOf(Set).isRequired,
  canSelectDictionaries: PropTypes.bool.isRequired
};

const Dictionary = compose(
  connect(
    ({ home: { selectedDicts } }) => ({ selectedDicts }),
    dispatch => ({ actions: bindActionCreators({ toggleDictionary }, dispatch) })
  ),
  onlyUpdateForKeys(["selectedDicts"])
)(Dict);

const Language = ({ node, root, canSelectDictionaries }) => {
  const language = node[0];
  const translations = language.translations;

  let langClass = "lang-name";
  if (root) {
    langClass = "root-lang-name";
  } else if (language.in_toc) {
    langClass = "confirmed-lang-name";
  }

  return (
    <li className="lang" id={id2str(language.id)}>
      <span className={langClass}>{translations && T(translations)}</span>
      <ul>
        {node.length > 1 &&
          node[1].map(n => <Language key={id2str(n[0].id)} node={n} canSelectDictionaries={canSelectDictionaries} />)}
        {language.dictionaries.map(d => (
          <Dictionary key={id2str(d.id)} dictionary={d} canSelectDictionaries={canSelectDictionaries} />
        ))}
      </ul>
    </li>
  );
};

Language.propTypes = {
  canSelectDictionaries: PropTypes.bool
};

Language.defaultProps = {
  canSelectDictionaries: false,
  root: false
};

const Grant = ({ node, root, ...rest }) => {
  return (
    <>
      <h3>{T(node[0].translations)}</h3>
      {node[1].map(n => (
        <Node key={id2str(n[0].id)} node={n} root={root} {...rest} />
      ))}
    </>
  );
};

const Organization = ({ node, root, ...rest }) => {
  return (
    <>
      <h3>{T(node[0].translations)}</h3>
      {node[1].map(n => (
        <Node key={id2str(n[0].id)} node={n} root={root} {...rest} />
      ))}
    </>
  );
};

const Node = ({ node, root, ...rest }) => {
  if (node[0].__typename == "Language") {
    return <Language node={node} root={true} {...rest} />;
  } else if (node[0].__typename == "Grant") {
    return <Grant node={node} root={true} {...rest} />;
  } else if (node[0].__typename == "Organization") {
    return <Organization node={node} root={true} {...rest} />;
  }
};

const Tree = ({ tree, canSelectDictionaries, selectorMode }) => {
  selectorStatus = selectorMode;

  return (
    <ul className="tree">
      {tree[0] ? (
        <Node key={id2str(tree[0].id)} node={tree} root={true} canSelectDictionaries={canSelectDictionaries} />
      ) : (
        tree[1].map(n => (
          <Node key={id2str(n[0].id)} node={n} root={true} canSelectDictionaries={canSelectDictionaries} />
        ))
      )}
    </ul>
  );
};

Tree.propTypes = {
  tree: PropTypes.array.isRequired,
  canSelectDictionaries: PropTypes.bool,
  selectorMode: PropTypes.bool
};

Tree.defaultProps = {
  canSelectDictionaries: false,
  selectorMode: false
};

export default compose()(Tree);
